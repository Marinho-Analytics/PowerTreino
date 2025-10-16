/**
 * Capitaliza a primeira letra de cada palavra em um texto
 * @param text - O texto a ser capitalizado
 * @returns O texto com as primeiras letras maiúsculas
 */
export const capitalizeWords = (text: string): string => {
  if (!text) return "";
  
  return text
    .toLowerCase()
    .split(" ")
    .map((word) => {
      if (word.length === 0) return word;
      // Palavras pequenas como "de", "da", "do" permanecem minúsculas
      const smallWords = ["de", "da", "do", "dos", "das", "e"];
      if (smallWords.includes(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
};

/**
 * Obtém as iniciais de um nome (primeiras letras de até 2 palavras)
 * @param name - O nome completo
 * @returns As iniciais em maiúsculo
 */
export const getInitials = (name: string): string => {
  if (!name) return "U";
  
  return name
    .split(" ")
    .filter((word) => word.length > 0)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
};
